 SPDX-License-Identifier MIT
pragma solidity ^0.8.20;

contract EduCertRegistry {
    address public owner;

    struct Certificate {
        address issuer;
        uint256 timestamp;
        bool isRevoked;
        bool exists;
    }

    mapping(address = bool) public authorizedIssuers;
    mapping(bytes32 = Certificate) private certificates;

    event IssuerStatusUpdated(address indexed issuer, bool status);
    event CertificateIssued(bytes32 indexed saltedHash, address indexed issuer, uint256 timestamp);
    event CertificateRevoked(bytes32 indexed saltedHash, address indexed issuer, uint256 timestamp);

    modifier onlyOwner() {
        require(msg.sender == owner, Solo la Master Authority puo' eseguire questa azione);
        _;
    }

    modifier onlyAuthorizedIssuer() {
        require(authorizedIssuers[msg.sender], Ente non autorizzato all'emissione);
        _;
    }

    constructor() {
        owner = msg.sender;
        authorizedIssuers[msg.sender] = true;
    }

    function setIssuerStatus(address issuer, bool status) external onlyOwner {
        authorizedIssuers[issuer] = status;
        emit IssuerStatusUpdated(issuer, status);
    }

    function issueCertificate(bytes32 saltedHash) external onlyAuthorizedIssuer {
        require(!certificates[saltedHash].exists, Certificato gia' registrato);
        certificates[saltedHash] = Certificate({
            issuer msg.sender,
            timestamp block.timestamp,
            isRevoked false,
            exists true
        });
        emit CertificateIssued(saltedHash, msg.sender, block.timestamp);
    }

    function revokeCertificate(bytes32 saltedHash) external onlyAuthorizedIssuer {
        require(certificates[saltedHash].exists, Certificato inesistente);
        require(certificates[saltedHash].issuer == msg.sender  msg.sender == owner, Non autorizzato a revocare);
        require(!certificates[saltedHash].isRevoked, Certificato gia' revocato);
        certificates[saltedHash].isRevoked = true;
        emit CertificateRevoked(saltedHash, msg.sender, block.timestamp);
    }

    function verifyCertificate(bytes32 saltedHash)
        external
        view
        returns (bool isValid, bool isRevoked, address issuer, uint256 timestamp)
    {
        Certificate memory cert = certificates[saltedHash];
        if (!cert.exists) {
            return (false, false, address(0), 0);
        }
        return (!cert.isRevoked, cert.isRevoked, cert.issuer, cert.timestamp);
    }
}